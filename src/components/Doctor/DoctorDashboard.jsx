import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Users, CheckCircle, FileText, Video, Eye } from 'lucide-react';
import { auth, db } from '../../firebase';
import { signOut } from 'firebase/auth';
import { ref, onValue } from 'firebase/database';

import PrescriptionModal from './PrescriptionModal';
import VideoCall from '../VideoCall';

const DoctorDashboard = ({ user, userData, onBack }) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [isPrescriptionOpen, setIsPrescriptionOpen] = useState(false);
  const [prescriptionReadOnly, setPrescriptionReadOnly] = useState(false);
  const [activeVideoCall, setActiveVideoCall] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('active');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4;

  useEffect(() => {
    setLoading(true);
    const bookingsRef = ref(db, 'bookings');
    const unsubscribe = onValue(bookingsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const list = Object.entries(data).map(([id, val]) => ({ id, ...val })).filter(b => {
          const idMatch = b.doctorId && userData?.doctorId && String(b.doctorId) === String(userData.doctorId);
          const nameMatch = b.doctorName && userData?.name && b.doctorName === userData.name;
          return idMatch || nameMatch;
        });
        list.sort((a, b) => new Date(b.date) - new Date(a.date));
        setBookings(list);
      } else {
        setBookings([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [userData]);

  const openWritePrescription = (apt) => {
    setSelectedBooking(apt);
    setPrescriptionReadOnly(false);
    setIsPrescriptionOpen(true);
  };

  const openViewPrescription = (apt) => {
    setSelectedBooking(apt);
    setPrescriptionReadOnly(true);
    setIsPrescriptionOpen(true);
  };

  const handleFilterChange = (filter) => {
    setSelectedFilter(filter);
    setCurrentPage(1);
  };

  const displayedBookings = bookings.filter(b => {
    const status = b.status?.toLowerCase() || 'booked';
    if (selectedFilter === 'active') {
      return status !== 'consulted' && status !== 'cancelled';
    } else if (selectedFilter === 'consulted') {
      return status === 'consulted';
    } else { // 'total'
      return status === 'booked' || status === 'cancelled';
    }
  });

  const totalPages = Math.ceil(displayedBookings.length / itemsPerPage);
  const paginatedBookings = displayedBookings.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const stats = [
    {
      id: 'total',
      label: 'Total Appointments',
      value: bookings.filter(b => {
        const s = b.status?.toLowerCase() || 'booked';
        return s === 'booked' || s === 'cancelled';
      }).length,
      icon: Calendar,
      color: 'text-primary-400',
      onClick: () => handleFilterChange('total')
    },
    {
      id: 'active',
      label: 'Active Appointments',
      value: bookings.filter(b => {
        const s = b.status?.toLowerCase() || 'booked';
        return s !== 'consulted' && s !== 'cancelled';
      }).length,
      icon: Users,
      color: 'text-blue-400',
      onClick: () => handleFilterChange('active')
    },
    {
      id: 'consulted',
      label: 'Consulted Patients',
      value: bookings.filter(b => b.status?.toLowerCase() === 'consulted').length,
      icon: CheckCircle,
      color: 'text-green-400',
      onClick: () => handleFilterChange('consulted')
    },
  ];

  return (
    <div className="min-h-screen pt-28 pb-12 px-4 sm:px-6 lg:px-8 bg-slate-950">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 glass-card p-8">
          <div>
            <h1 className="text-3xl font-bold text-white">
              Welcome Back, <span className="text-gradient">{userData?.name || 'Doctor'}</span>
            </h1>
            <p className="text-slate-400 mt-2">Manage your schedule and patients for today.</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {stats.map((stat, i) => {
            const isActive = stat.id === selectedFilter;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`glass-card p-6 group hover:border-white/20 transition-all ${stat.onClick ? 'cursor-pointer hover:bg-white/5' : ''} ${isActive ? 'ring-2 ring-primary-500 bg-white/5 border-white/20' : ''}`}
                onClick={stat.onClick}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-2xl bg-white/5 ${stat.color}`}>
                    <stat.icon size={24} />
                  </div>
                  <span className="text-3xl font-bold text-white">{stat.value}</span>
                </div>
                <p className="text-slate-400 font-medium">{stat.label}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Appointments List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white uppercase tracking-wider">
              {selectedFilter === 'active'
                ? 'Active Appointments'
                : selectedFilter === 'consulted'
                  ? 'Consulted Patients'
                  : 'Total Appointments (Booked & Cancelled)'}
            </h3>
            <span className="text-xs text-slate-400 bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
              Showing {displayedBookings.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence mode="popLayout">
              {paginatedBookings.map((apt) => {
                const isCancelled = apt.status?.toLowerCase() === 'cancelled';
                const isConsulted = apt.status?.toLowerCase() === 'consulted';
                return (
                  <motion.div
                    key={apt.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`glass-card p-4 flex items-center justify-between group hover:bg-white/5 transition-all ${isCancelled ? 'border-red-500/20 bg-red-500/5' : isConsulted ? 'border-green-500/20 bg-green-500/5' : ''}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-xl ${isCancelled ? 'bg-red-500/10 text-red-400' : isConsulted ? 'bg-green-500/10 text-green-400' : 'bg-primary-500/10 text-primary-400'}`}>
                        {apt.userName?.[0] || 'P'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-white font-semibold">{apt.userName}</h4>
                          {isCancelled && (
                            <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                              Cancelled
                            </span>
                          )}
                          {isConsulted && (
                            <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                              Consulted
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">Token #{apt.token} • {apt.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isCancelled ? (
                        <span className="text-xs font-semibold text-red-400 bg-red-500/10 px-3 py-2 rounded-2xl border border-red-500/10">
                          Cancelled
                        </span>
                      ) : isConsulted ? (
                        <>
                          {apt.prescribed && (
                            <button
                              onClick={() => openViewPrescription(apt)}
                              className="p-3 rounded-2xl bg-primary-500/10 text-primary-400 hover:bg-primary-500/20 transition-all flex items-center gap-2 font-bold text-xs"
                            >
                              <Eye size={16} />
                              View Prescription
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          {apt.consultationType === 'online' && !apt.prescribed && (
                            <button
                              onClick={() => setActiveVideoCall(apt)}
                              className="p-3 rounded-2xl bg-accent-500/10 text-accent-400 hover:bg-accent-500/20 transition-all flex items-center gap-2 font-bold text-xs"
                            >
                              <Video size={16} />
                              Join Video Call
                            </button>
                          )}
                          <button
                            onClick={() => openWritePrescription(apt)}
                            className={`p-3 rounded-2xl transition-all flex items-center gap-2 font-bold text-xs ${apt.prescribed ? 'bg-green-500/20 text-green-400' : 'bg-primary-500/10 text-primary-400 hover:bg-primary-500/20'}`}
                          >
                            <FileText size={16} />
                            {apt.prescribed ? 'Prescription Issued' : 'Write Prescription'}
                          </button>
                        </>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
          {!loading && displayedBookings.length === 0 && (
            <p className="text-center text-slate-500 py-10">No appointments found matching this filter.</p>
          )}
          {loading && <p className="text-center text-slate-500 py-10">Loading your schedule...</p>}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                className="px-4 py-2 rounded-xl border border-white/10 bg-white/5 text-sm font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-all disabled:opacity-40 disabled:hover:bg-white/5 disabled:hover:text-slate-300 disabled:cursor-not-allowed"
              >
                Previous
              </button>

              {Array.from({ length: totalPages }, (_, idx) => {
                const pageNumber = idx + 1;
                const isCurrent = pageNumber === currentPage;
                return (
                  <button
                    key={pageNumber}
                    onClick={() => setCurrentPage(pageNumber)}
                    className={`w-10 h-10 rounded-xl border text-sm font-bold transition-all ${isCurrent
                      ? 'border-primary-500 bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                  >
                    {pageNumber}
                  </button>
                );
              })}

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                className="px-4 py-2 rounded-xl border border-white/10 bg-white/5 text-sm font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-all disabled:opacity-40 disabled:hover:bg-white/5 disabled:hover:text-slate-300 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Video Call */}
      <AnimatePresence>
        {activeVideoCall && (
          <VideoCall
            roomId={`booking_${activeVideoCall.id}`}
            userId={`doctor_${userData?.id || 'doc'}`}
            userName={userData?.name || 'Doctor'}
            onLeave={() => setActiveVideoCall(null)}
          />
        )}
      </AnimatePresence>

      {/* Prescription Modal */}
      <PrescriptionModal
        isOpen={isPrescriptionOpen}
        onClose={() => { setIsPrescriptionOpen(false); setSelectedBooking(null); }}
        booking={selectedBooking}
        readOnly={prescriptionReadOnly}
      />
    </div>
  );
};

export default DoctorDashboard;
