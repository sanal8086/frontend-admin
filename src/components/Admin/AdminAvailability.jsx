import { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { ref, onValue, update, set, get } from 'firebase/database';
import { Calendar as CalendarIcon, Clock, Check, X, User, ChevronLeft, ChevronRight } from 'lucide-react';
import API_BASE_URL from '../../config';
import Swal from 'sweetalert2';
import { sendCancellationEmail } from '../../services/emailService';

const AdminAvailability = () => {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [availability, setAvailability] = useState({});
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Calendar state
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [editingDate, setEditingDate] = useState(null);
  const [timeForm, setTimeForm] = useState({ start: '09:00', end: '23:59', type: 'offline' });

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/doctors`);
      const data = await res.json();
      setDoctors(data);
      if (data.length > 0) handleSelectDoctor(data[0]);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching doctors:", error);
    }
  };

  const handleSelectDoctor = (doctor) => {
    setSelectedDoctor(doctor);
    const availRef = ref(db, `availability/${doctor.id}`);
    onValue(availRef, (snapshot) => {
      setAvailability(snapshot.val() || {});
    });
  };

  const saveAvailability = async (dateStr, data) => {
    if (!selectedDoctor) return;
    try {
      await update(ref(db, `availability/${selectedDoctor.id}`), {
        [dateStr]: data
      });
      setEditingDate(null);
    } catch (error) {
      console.error("Update failed:", error);
    }
  };

  const cancelAppointmentsAndNotify = async (dateStr) => {
    try {
      const bookingsRef = ref(db, 'bookings');
      const snapshot = await get(bookingsRef);
      if (snapshot.exists()) {
        const allBookings = snapshot.val();
        const updates = {};
        
        for (const [id, booking] of Object.entries(allBookings)) {
          if (
            booking.doctorId === selectedDoctor.id && 
            booking.date === dateStr && 
            booking.status?.toLowerCase() !== 'consulted' && 
            booking.status?.toLowerCase() !== 'cancelled'
          ) {
            updates[`${id}/status`] = 'Cancelled';
            if (booking.userEmail) {
              sendCancellationEmail(booking.userEmail, {
                name: booking.userName,
                doctorName: booking.doctorName,
                date: booking.date,
                token: booking.token
              }).catch(err => console.error("Email error:", err));
            }
          }
        }
        
        if (Object.keys(updates).length > 0) {
          await update(bookingsRef, updates);
          Swal.fire('Appointments Cancelled', 'Affected appointments have been cancelled and emails sent.', 'success');
        }
      }
    } catch (error) {
      console.error("Error cancelling appointments:", error);
    }
  };

  const handleCellClick = async (dateStr) => {
    const avail = availability[dateStr];
    const isAvailable = typeof avail === 'object' ? avail.isAvailable : avail !== false;
    const formattedDate = new Date(dateStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    if (isAvailable) {
      const result = await Swal.fire({
        title: formattedDate,
        text: "This date is currently enabled.",
        icon: 'info',
        showCancelButton: true,
        showDenyButton: true,
        confirmButtonText: 'Keep Enabled',
        denyButtonText: 'Disable Date',
        cancelButtonText: 'Set Times',
        confirmButtonColor: '#28a394',
        denyButtonColor: '#ef4444',
        cancelButtonColor: '#334155',
        background: '#0f172a',
        color: '#fff',
      });

      if (result.isDenied) {
        await saveAvailability(dateStr, false);
        await cancelAppointmentsAndNotify(dateStr);
      } else if (result.isDismissed && result.dismiss === Swal.DismissReason.cancel) {
        setEditingDate(dateStr);
        const data = availability[dateStr];
        setTimeForm(typeof data === 'object' 
          ? { start: data.startTime, end: data.endTime, type: data.type || 'offline' } 
          : { start: '09:00', end: '23:59', type: 'offline' });
      }
    } else {
      const result = await Swal.fire({
        title: `Enable ${formattedDate}?`,
        text: "Mark this doctor as available for this date?",
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Yes, Enable',
        cancelButtonText: 'No, Cancel',
        confirmButtonColor: '#28a394',
        background: '#0f172a',
        color: '#fff',
      });

      if (result.isConfirmed) {
        saveAvailability(dateStr, {
          isAvailable: true,
          startTime: '09:00',
          endTime: '23:59',
          type: 'offline'
        });
      }
    }
  };
  const handleTimeSubmit = (e) => {
    e.preventDefault();
    saveAvailability(editingDate, {
      isAvailable: true,
      startTime: timeForm.start,
      endTime: timeForm.end,
      type: timeForm.type
    });
  };

  // Calendar Helpers
  const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const renderCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const days = daysInMonth(year, month);
    const startDay = firstDayOfMonth(year, month);
    const calendar = [];

    for (let i = 0; i < startDay; i++) {
      calendar.push(<div key={`empty-${i}`} className="aspect-square opacity-0" />);
    }

    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);

    for (let d = 1; d <= days; d++) {
      const cellDate = new Date(year, month, d);
      const isPast = cellDate < todayDate;
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const avail = availability[dateStr];
      const isAvailable = typeof avail === 'object' ? avail.isAvailable : avail !== false;
      const isToday = new Date().toDateString() === cellDate.toDateString();

      calendar.push(
        <div
          key={d}
          onClick={() => { if (!isPast) handleCellClick(dateStr) }}
          className={`aspect-square flex items-center justify-center transition-all relative ${
            isPast 
              ? 'opacity-10 cursor-not-allowed bg-white/5 border border-white/5' 
              : 'glass-card group cursor-pointer hover:scale-105 active:scale-95'
            } ${
              !isPast && isAvailable
              ? 'bg-primary-500/20 border-primary-500/50 shadow-[0_0_15px_rgba(40,163,148,0.2)]'
              : ''
            } ${!isPast && !isAvailable ? 'opacity-20 hover:opacity-40 border-white/5' : ''}
            ${isToday ? 'ring-2 ring-white/50' : ''}`}
        >
          <span className={`text-lg font-black ${isAvailable && !isPast ? 'text-white' : 'text-slate-500'}`}>{d}</span>

          {isAvailable && !isPast && (
            <div className="absolute top-1 right-1 flex flex-col gap-1 items-end">
              <div className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-pulse" />
              {typeof avail === 'object' && (
                <div className="text-[8px] font-bold text-primary-400/60 uppercase">
                  {avail.type === 'online' ? 'Online' : 'Offline'}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    return calendar;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-8">

        {/* Doctor List */}
        <div className="w-full md:w-72 shrink-0">
          <div className="glass-card p-2 space-y-1">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-black px-4 py-2">Select Doctor</p>
            {(() => {
              const indexOfLastItem = currentPage * itemsPerPage;
              const indexOfFirstItem = indexOfLastItem - itemsPerPage;
              const currentItems = doctors.slice(indexOfFirstItem, indexOfLastItem);
              const totalPages = Math.ceil(doctors.length / itemsPerPage);

              return (
                <>
                  {currentItems.map(doc => (
                    <button
                      key={doc.id}
                      onClick={() => handleSelectDoctor(doc)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${selectedDoctor?.id === doc.id
                          ? 'bg-primary-500/10 text-primary-400 border border-primary-500/20'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                      <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-xs">
                        <User size={14} />
                      </div>
                      <span className="truncate">{doc.name}</span>
                    </button>
                  ))}

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between gap-2 px-2 pt-4 mt-2 border-t border-white/5">
                      <button
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        className="p-2 rounded-lg hover:bg-white/5 disabled:opacity-20 text-slate-400"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <span className="text-[10px] text-slate-500 font-bold uppercase">{currentPage} / {totalPages}</span>
                      <button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        className="p-2 rounded-lg hover:bg-white/5 disabled:opacity-20 text-slate-400"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>

        {/* Calendar View */}
        <div className="flex-grow">
          {selectedDoctor ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 glass-card p-4">
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedDoctor.name}</h3>
                  <p className="text-sm text-slate-400">Manage monthly availability & shifts</p>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => {
                      const prev = new Date(currentMonth);
                      prev.setMonth(prev.getMonth() - 1);
                      setCurrentMonth(prev);
                    }}
                    className="p-2 hover:bg-white/5 rounded-xl text-slate-400"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <span className="text-lg font-bold text-white min-w-[140px] text-center">
                    {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </span>
                  <button
                    onClick={() => {
                      const next = new Date(currentMonth);
                      next.setMonth(next.getMonth() + 1);
                      setCurrentMonth(next);
                    }}
                    className="p-2 hover:bg-white/5 rounded-xl text-slate-400"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto pb-4">
                <div className="grid grid-cols-7 gap-2 min-w-[500px]">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                    <div key={d} className="text-center py-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-600">{d}</div>
                  ))}
                  {renderCalendar()}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card p-20 text-center text-slate-500">
              <CalendarIcon size={48} className="mx-auto mb-4 opacity-20" />
              <p>Select a doctor to manage their calendar</p>
            </div>
          )}
        </div>
      </div>

      {/* Time Picker Modal */}
      {editingDate && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-card p-8 w-full max-w-md relative">
            <button onClick={() => setEditingDate(null)} className="absolute top-4 right-4 text-slate-500 hover:text-white">
              <X size={20} />
            </button>
            <h3 className="text-2xl font-bold text-white mb-2">Set Working Hours</h3>
            <p className="text-sm text-slate-400 mb-6">{new Date(editingDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>

            <form onSubmit={handleTimeSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">Start Time</label>
                  <div className="relative">
                    <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={16} />
                    <input
                      type="time"
                      value={timeForm.start}
                      onChange={e => setTimeForm({ ...timeForm, start: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-primary-500 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">End Time</label>
                  <div className="relative">
                    <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-accent-400" size={16} />
                    <input
                      type="time"
                      value={timeForm.end}
                      onChange={e => setTimeForm({ ...timeForm, end: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-primary-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-3">Consultation Type</label>
                <div className="flex gap-2 p-1 bg-white/5 rounded-2xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => setTimeForm({ ...timeForm, type: 'offline' })}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${timeForm.type === 'offline' ? 'bg-primary-500 text-white' : 'text-slate-500 hover:text-white'}`}
                  >
                    Hospital (In-Person)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimeForm({ ...timeForm, type: 'online' })}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${timeForm.type === 'online' ? 'bg-accent-500 text-white' : 'text-slate-500 hover:text-white'}`}
                  >
                    Online (Video)
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-primary w-full py-4">Save Availability</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAvailability;
