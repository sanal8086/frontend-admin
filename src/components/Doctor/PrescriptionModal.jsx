import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash2, FileText, Calendar, Clock, Activity } from 'lucide-react';
import { db } from '../../firebase';
import { ref, push, set, update, get } from 'firebase/database';
import Swal from 'sweetalert2';
import { sendPrescriptionPDF } from '../../services/emailService';

const PrescriptionModal = ({ isOpen, onClose, booking, readOnly }) => {
  const [patientAge, setPatientAge] = useState('');
  const [medicines, setMedicines] = useState([
    { name: '', dosage: '', morning: false, noon: false, night: false, relation: 'after', duration: '5' }
  ]);
  const [nextVisit, setNextVisit] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && booking && readOnly) {
      const prescriptionsRef = ref(db, 'prescriptions');
      get(prescriptionsRef).then((snapshot) => {
        const data = snapshot.val();
        if (data) {
          const matchedPrescription = Object.values(data).find(
            (pres) => pres && pres.bookingId === booking.id
          );
          if (matchedPrescription) {
            setPatientAge(matchedPrescription.patientAge || '');
            setMedicines(matchedPrescription.medicines || []);
            setNextVisit(matchedPrescription.nextVisit || '');
            setNotes(matchedPrescription.notes || '');
          } else {
            // Reset if not found (unexpected)
            setPatientAge('');
            setMedicines([
              { name: '', dosage: '', morning: false, noon: false, night: false, relation: 'after', duration: '5' }
            ]);
            setNextVisit('');
            setNotes('');
          }
        }
      }).catch((err) => {
        console.error("Error fetching prescription:", err);
      });
    } else if (isOpen && booking && !readOnly) {
      setPatientAge('');
      setMedicines([
        { name: '', dosage: '', morning: false, noon: false, night: false, relation: 'after', duration: '5' }
      ]);
      setNextVisit('');
      setNotes('');
    }
  }, [isOpen, booking, readOnly]);

  const addMedicine = () => {
    setMedicines([...medicines, { name: '', dosage: '', morning: false, noon: false, night: false, relation: 'after', duration: '5' }]);
  };

  const removeMedicine = (index) => {
    setMedicines(medicines.filter((_, i) => i !== index));
  };

  const updateMedicine = (index, field, value) => {
    const updated = [...medicines];
    updated[index][field] = value;
    setMedicines(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!booking) return;
    
    if (parseInt(patientAge) <= 0) {
      Swal.fire({ icon: 'error', title: 'Invalid Age', text: 'Patient age must be a positive number.', background: '#0f172a', color: '#fff' });
      setIsSaving(false);
      return;
    }

    setIsSaving(true);

    const prescriptionData = {
      bookingId: booking.id,
      patientName: booking.userName,
      patientEmail: booking.userEmail,
      patientAge,
      token: booking.token,
      doctorId: booking.doctorId,
      doctorName: booking.doctorName,
      date: new Date().toISOString().split('T')[0],
      medicines,
      nextVisit,
      notes,
      createdAt: new Date().toISOString()
    };

    try {
      const presRef = push(ref(db, 'prescriptions'));
      await set(presRef, prescriptionData);
      
      // Update booking to mark it as Consulted
      await update(ref(db, `bookings/${booking.id}`), { prescribed: true, status: 'Consulted' });
      
      // Update live status for the doctor
      const dateStr = booking.date;
      await set(ref(db, `live_status/${booking.doctorId}/${dateStr}/currentToken`), booking.token);

      // Send PDF Email
      try {
        await sendPrescriptionPDF(prescriptionData);
      } catch (emailErr) {
        console.error("Failed to send PDF email:", emailErr);
      }

      Swal.fire({
        icon: 'success',
        title: 'Prescription Saved',
        text: 'The prescription has been recorded successfully.',
        background: '#0f172a',
        color: '#fff',
        confirmButtonColor: '#28a394'
      });
      onClose();
    } catch (error) {
      console.error("Save failed:", error);
      Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to save prescription' });
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/90 backdrop-blur-md"
        onClick={onClose}
      />
      
      <motion.div 
        initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
        className="relative w-full max-w-4xl glass-card max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-500/20 rounded-xl text-primary-400">
              <FileText size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {readOnly ? 'View Prescription' : 'Create Prescription'}
              </h2>
              <p className="text-xs text-slate-400">Patient: {booking.userName} • Token #{booking.token}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-all">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8">
          {/* Patient Details Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Patient Age</label>
              <input 
                required 
                type="number" 
                min="1"
                value={patientAge} 
                onChange={e => setPatientAge(e.target.value)}
                className="form-input disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-slate-800" 
                placeholder="Years"
                disabled={readOnly}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Patient Email</label>
              <input 
                type="email" 
                value={booking.userEmail || 'N/A'} 
                disabled
                className="form-input opacity-60 cursor-not-allowed bg-slate-800" 
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Date</label>
              <div className="form-input flex items-center gap-2 opacity-60">
                <Calendar size={16} />
                {booking.date || new Date().toLocaleDateString()}
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Token Number</label>
              <div className="form-input flex items-center gap-2 opacity-60 font-bold text-primary-400">
                <Activity size={16} />
                {booking.token}
              </div>
            </div>
          </div>

          {/* Medicines Section */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Clock size={20} className="text-primary-400" />
                Medications
              </h3>
              {!readOnly && (
                <button 
                  type="button" 
                  onClick={addMedicine}
                  className="flex items-center gap-2 text-sm text-primary-400 hover:text-primary-300 transition-all"
                >
                  <Plus size={16} /> Add Medicine
                </button>
              )}
            </div>

            <div className="space-y-4">
              {medicines.map((med, index) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={index}
                  className="p-6 bg-white/5 rounded-3xl border border-white/10 space-y-4 relative group"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      required 
                      placeholder="Medicine Name" 
                      className="form-input bg-slate-900 disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-slate-800"
                      value={med.name}
                      onChange={e => updateMedicine(index, 'name', e.target.value)}
                      disabled={readOnly}
                    />
                    <input 
                      placeholder="Dosage (e.g. 500mg)" 
                      className="form-input bg-slate-900 disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-slate-800"
                      value={med.dosage}
                      onChange={e => updateMedicine(index, 'dosage', e.target.value)}
                      disabled={readOnly}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-6 pt-2">
                    {/* Timing Checkboxes */}
                    <div className="flex items-center gap-4">
                      <p className="text-xs font-bold text-slate-500 uppercase">Schedule:</p>
                      <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                        <input type="checkbox" checked={med.morning} onChange={e => updateMedicine(index, 'morning', e.target.checked)} className="accent-primary-500" disabled={readOnly} /> Morn
                      </label>
                      <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                        <input type="checkbox" checked={med.noon} onChange={e => updateMedicine(index, 'noon', e.target.checked)} className="accent-primary-500" disabled={readOnly} /> Noon
                      </label>
                      <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                        <input type="checkbox" checked={med.night} onChange={e => updateMedicine(index, 'night', e.target.checked)} className="accent-primary-500" disabled={readOnly} /> Night
                      </label>
                    </div>

                    {/* Food Relation */}
                    <div className="flex items-center gap-3">
                      <p className="text-xs font-bold text-slate-500 uppercase">Food:</p>
                      <select 
                        className="bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                        value={med.relation}
                        onChange={e => updateMedicine(index, 'relation', e.target.value)}
                        disabled={readOnly}
                      >
                        <option value="after">After Food</option>
                        <option value="before">Before Food</option>
                      </select>
                    </div>

                    {/* Duration */}
                    <div className="flex items-center gap-3">
                      <p className="text-xs font-bold text-slate-500 uppercase">Duration:</p>
                      <input 
                        type="number" 
                        min="1"
                        className="w-16 bg-slate-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                        value={med.duration}
                        onChange={e => updateMedicine(index, 'duration', e.target.value)}
                        disabled={readOnly}
                      />
                      <span className="text-xs text-slate-500">Days</span>
                    </div>
                  </div>

                  {medicines.length > 1 && !readOnly && (
                    <button 
                      type="button" 
                      onClick={() => removeMedicine(index)}
                      className="absolute top-4 right-4 p-2 text-red-500/50 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </motion.div>
              ))}
            </div>
          </div>

          {/* Footer details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
            <div className="space-y-4">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Clinical Notes</label>
              <textarea 
                rows="4" 
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="form-input resize-none disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-slate-800" 
                placeholder="Enter observations, diagnosis or advice..."
                disabled={readOnly}
              ></textarea>
            </div>
            <div className="space-y-4">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Next Visit Recommendation</label>
              <input 
                type="date" 
                value={nextVisit}
                onChange={e => setNextVisit(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="form-input disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-slate-800" 
                disabled={readOnly}
              />
              {!readOnly && (
                <div className="p-4 bg-primary-500/5 rounded-2xl border border-primary-500/10 text-xs text-slate-400">
                  Tip: Marking a next visit date will notify the patient via email.
                </div>
              )}
            </div>
          </div>
        </form>

        {!readOnly && (
          <div className="p-6 border-t border-white/10 bg-white/5 flex gap-4">
            <button 
              type="submit" 
              onClick={handleSubmit}
              disabled={isSaving}
              className="btn-primary flex-grow py-4 flex items-center justify-center gap-2"
            >
              {isSaving ? 'Saving...' : (
                <>
                  <FileText size={20} />
                  Save & Issue Prescription
                </>
              )}
            </button>
            <button 
              type="button" 
              onClick={onClose}
              className="px-8 py-4 rounded-2xl border border-white/10 text-slate-400 hover:bg-white/5 transition-all"
            >
              Cancel
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default PrescriptionModal;
